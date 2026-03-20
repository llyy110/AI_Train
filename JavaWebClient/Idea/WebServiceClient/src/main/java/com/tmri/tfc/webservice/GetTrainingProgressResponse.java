
package com.tmri.tfc.webservice;

import javax.xml.bind.JAXBElement;
import javax.xml.bind.annotation.XmlAccessType;
import javax.xml.bind.annotation.XmlAccessorType;
import javax.xml.bind.annotation.XmlElementRef;
import javax.xml.bind.annotation.XmlType;


/**
 * <p>get_training_progressResponse complex type的 Java 类。
 * 
 * <p>以下模式片段指定包含在此类中的预期内容。
 * 
 * <pre>
 * &lt;complexType name="get_training_progressResponse">
 *   &lt;complexContent>
 *     &lt;restriction base="{http://www.w3.org/2001/XMLSchema}anyType">
 *       &lt;sequence>
 *         &lt;element name="get_training_progressResult" type="{http://www.w3.org/2001/XMLSchema}string" minOccurs="0"/>
 *       &lt;/sequence>
 *     &lt;/restriction>
 *   &lt;/complexContent>
 * &lt;/complexType>
 * </pre>
 * 
 * 
 */
@XmlAccessorType(XmlAccessType.FIELD)
@XmlType(name = "get_training_progressResponse", propOrder = {
    "getTrainingProgressResult"
})
public class GetTrainingProgressResponse {

    @XmlElementRef(name = "get_training_progressResult", namespace = "http://webservice.tfc.tmri.com", type = JAXBElement.class, required = false)
    protected JAXBElement<String> getTrainingProgressResult;

    /**
     * 获取getTrainingProgressResult属性的值。
     * 
     * @return
     *     possible object is
     *     {@link JAXBElement }{@code <}{@link String }{@code >}
     *     
     */
    public JAXBElement<String> getGetTrainingProgressResult() {
        return getTrainingProgressResult;
    }

    /**
     * 设置getTrainingProgressResult属性的值。
     * 
     * @param value
     *     allowed object is
     *     {@link JAXBElement }{@code <}{@link String }{@code >}
     *     
     */
    public void setGetTrainingProgressResult(JAXBElement<String> value) {
        this.getTrainingProgressResult = value;
    }

}
