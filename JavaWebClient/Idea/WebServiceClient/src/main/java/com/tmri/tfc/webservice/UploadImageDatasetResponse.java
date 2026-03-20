
package com.tmri.tfc.webservice;

import javax.xml.bind.JAXBElement;
import javax.xml.bind.annotation.XmlAccessType;
import javax.xml.bind.annotation.XmlAccessorType;
import javax.xml.bind.annotation.XmlElementRef;
import javax.xml.bind.annotation.XmlType;


/**
 * <p>uploadImageDatasetResponse complex type的 Java 类。
 * 
 * <p>以下模式片段指定包含在此类中的预期内容。
 * 
 * <pre>
 * &lt;complexType name="uploadImageDatasetResponse">
 *   &lt;complexContent>
 *     &lt;restriction base="{http://www.w3.org/2001/XMLSchema}anyType">
 *       &lt;sequence>
 *         &lt;element name="uploadImageDatasetResult" type="{http://www.w3.org/2001/XMLSchema}string" minOccurs="0"/>
 *       &lt;/sequence>
 *     &lt;/restriction>
 *   &lt;/complexContent>
 * &lt;/complexType>
 * </pre>
 * 
 * 
 */
@XmlAccessorType(XmlAccessType.FIELD)
@XmlType(name = "uploadImageDatasetResponse", propOrder = {
    "uploadImageDatasetResult"
})
public class UploadImageDatasetResponse {

    @XmlElementRef(name = "uploadImageDatasetResult", namespace = "http://webservice.tfc.tmri.com", type = JAXBElement.class, required = false)
    protected JAXBElement<String> uploadImageDatasetResult;

    /**
     * 获取uploadImageDatasetResult属性的值。
     * 
     * @return
     *     possible object is
     *     {@link JAXBElement }{@code <}{@link String }{@code >}
     *     
     */
    public JAXBElement<String> getUploadImageDatasetResult() {
        return uploadImageDatasetResult;
    }

    /**
     * 设置uploadImageDatasetResult属性的值。
     * 
     * @param value
     *     allowed object is
     *     {@link JAXBElement }{@code <}{@link String }{@code >}
     *     
     */
    public void setUploadImageDatasetResult(JAXBElement<String> value) {
        this.uploadImageDatasetResult = value;
    }

}
