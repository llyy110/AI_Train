
package com.tmri.tfc.webservice;

import javax.xml.bind.JAXBElement;
import javax.xml.bind.annotation.XmlAccessType;
import javax.xml.bind.annotation.XmlAccessorType;
import javax.xml.bind.annotation.XmlElementRef;
import javax.xml.bind.annotation.XmlType;


/**
 * <p>file_selectingResponse complex type的 Java 类。
 * 
 * <p>以下模式片段指定包含在此类中的预期内容。
 * 
 * <pre>
 * &lt;complexType name="file_selectingResponse">
 *   &lt;complexContent>
 *     &lt;restriction base="{http://www.w3.org/2001/XMLSchema}anyType">
 *       &lt;sequence>
 *         &lt;element name="file_selectingResult" type="{http://webservice.tfc.tmri.com}stringArray" minOccurs="0"/>
 *       &lt;/sequence>
 *     &lt;/restriction>
 *   &lt;/complexContent>
 * &lt;/complexType>
 * </pre>
 * 
 * 
 */
@XmlAccessorType(XmlAccessType.FIELD)
@XmlType(name = "file_selectingResponse", propOrder = {
    "fileSelectingResult"
})
public class FileSelectingResponse {

    @XmlElementRef(name = "file_selectingResult", namespace = "http://webservice.tfc.tmri.com", type = JAXBElement.class, required = false)
    protected JAXBElement<StringArray> fileSelectingResult;

    /**
     * 获取fileSelectingResult属性的值。
     * 
     * @return
     *     possible object is
     *     {@link JAXBElement }{@code <}{@link StringArray }{@code >}
     *     
     */
    public JAXBElement<StringArray> getFileSelectingResult() {
        return fileSelectingResult;
    }

    /**
     * 设置fileSelectingResult属性的值。
     * 
     * @param value
     *     allowed object is
     *     {@link JAXBElement }{@code <}{@link StringArray }{@code >}
     *     
     */
    public void setFileSelectingResult(JAXBElement<StringArray> value) {
        this.fileSelectingResult = value;
    }

}
